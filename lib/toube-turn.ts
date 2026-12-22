import { type ChatMessage, type ToubeLocale, type ToubeResult, toubeReply } from "@/lib/toube";
import { summarizeConversation } from "@/lib/toube-compact";
import type { ToubeCtx } from "@/lib/toube-ctx";
import { executeToubeRead } from "@/lib/toube-reads";

// Quantas mensagens do histórico mandar ao modelo (segura custo/contexto).
const HISTORY_WINDOW = 20;
// Ao cruzar este total de mensagens cruas numa sessão, as mais antigas são
// resumidas no summary rolante e podadas — mantém ~HISTORY_WINDOW vivas.
const COMPACT_TRIGGER = 30;

/**
 * Compacta a sessão se ela passou do limiar: resume as mais antigas num resumo
 * rolante e só DEPOIS de salvar poda as cruas. Falha do resumo → não poda nada
 * (nunca perde mensagem por erro do modelo). Devolve o resumo vigente.
 */
async function compactIfNeeded(
  ctx: ToubeCtx,
  sessionId: string,
  locale: ToubeLocale,
): Promise<string | null> {
  const { data: sRow } = await ctx.supabase
    .from("toube_sessions")
    .select("summary")
    .eq("id", sessionId)
    .eq("user_id", ctx.userId)
    .single();
  let sessionSummary: string | null = sRow?.summary ?? null;

  const { count: rawCount } = await ctx.supabase
    .from("toube_messages")
    .select("id", { count: "exact", head: true })
    .eq("session_id", sessionId)
    .eq("user_id", ctx.userId);

  if ((rawCount ?? 0) < COMPACT_TRIGGER) return sessionSummary;

  const dropN = (rawCount ?? 0) - HISTORY_WINDOW;
  const { data: oldest } = await ctx.supabase
    .from("toube_messages")
    .select("id, role, content")
    .eq("session_id", sessionId)
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: true })
    .limit(dropN);
  if (!oldest || oldest.length === 0) return sessionSummary;

  try {
    const newSummary = await summarizeConversation(
      sessionSummary,
      oldest.map((m) => ({ role: m.role, content: m.content })),
      locale,
    );
    const trimmed = newSummary.trim();
    if (!trimmed) {
      // Resumo vazio ou truncado (finish_reason === "length"): aborta poda.
      return sessionSummary;
    }
    const { error: upErr } = await ctx.supabase
      .from("toube_sessions")
      .update({ summary: trimmed })
      .eq("id", sessionId)
      .eq("user_id", ctx.userId);
    if (upErr) throw upErr; // resumo não salvou → não poda nada
    await ctx.supabase
      .from("toube_messages")
      .delete()
      .in(
        "id",
        oldest.map((m) => m.id),
      )
      .eq("user_id", ctx.userId);
    sessionSummary = trimmed;
  } catch (e) {
    // Gemini fora ou resumo inválido: mantém as cruas, segue a rodada normal.
    console.warn("[toube-turn] compactação falhou, mantendo mensagens originais:", e);
  }
  return sessionSummary;
}

/**
 * Metas + tarefas ativas, categorias e exercícios da pessoa — o Toube usa pra
 * orientar E pra editar/concluir/deletar (por isso vai o id de cada uma).
 * Só os domínios relevantes para o turno são consultados e injetados, em formato
 * compacto, pra economizar tokens sem perder acesso a UUIDs em ações.
 */
// Rótulos do contexto. Ficam no idioma da conversa porque prompt bilíngue faz o
// modelo vazar pro outro idioma no meio da resposta — os DADOS (títulos das
// metas, categorias, exercícios) nunca são traduzidos: são a fala da pessoa.
const CTX_LABELS = {
  "pt-BR": {
    header: (dia: string, data: string, hora: string) => `Hoje: ${dia}, ${data}, ${hora} (BRT).`,
    omitted: "Catálogos omitidos nesta mensagem; use as ferramentas de consulta se precisar.",
    goals: "METAS(id|título|prazo|desc):",
    noGoals: "METAS: nenhuma ativa.",
    tasks: "TAREFAS(id|título|até):",
    cats: "CATEGORIAS(id|nome|tipo):",
    income: "receita",
    expense: "gasto",
    exercises: "EXERCÍCIOS(id|nome|grupo):",
    weekdayLocale: "pt-BR",
  },
  en: {
    header: (dia: string, data: string, hora: string) => `Today: ${dia}, ${data}, ${hora} (BRT).`,
    omitted: "Catalogs omitted for this message; use read tools if data is needed.",
    goals: "GOALS(id|title|due|desc):",
    noGoals: "GOALS: none active.",
    tasks: "TASKS(id|title|due):",
    cats: "CATEGORIES(id|name|kind):",
    income: "income",
    expense: "expense",
    exercises: "EXERCISES(id|name|group):",
    weekdayLocale: "en-US",
  },
} as const;

export type ContextScopes = {
  goals: boolean;
  tasks: boolean;
  finance: boolean;
  exercises: boolean;
};

const ALL_SCOPES: ContextScopes = { goals: true, tasks: true, finance: true, exercises: true };
const NO_SCOPES: ContextScopes = { goals: false, tasks: false, finance: false, exercises: false };

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

const PURE_GREETING_RE =
  /^(oi+|ola+|opa+|e ai|eai|fala|salve|bom dia|boa tarde|boa noite|tudo bem|td bem|beleza|blz|valeu|vlw|obrigad[oa]|brigado|ok+|certo|entendi|show|top|perfeito|tchau|ate mais|hi+|hello+|hey+|good morning|good afternoon|good evening|thanks|thank you|bye|got it|cool|nice)[!.,?\s]*$/;

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const GOALS_RE = /\b(meta|metas|objetivo|objetivos|prazo|prazos|goal|goals|deadline|target)\b/;
const TASKS_RE =
  /\b(tarefa|tarefas|afazer|afazeres|pendente|pendentes|pendencia|pendencias|task|tasks|todo|to-do|checklist)\b/;
const FINANCE_RE =
  /\b(financ\w*|gast\w*|receit\w*|entrada\w*|salari\w*|saldo|pag\w*|compr\w*|cust\w*|conta|contas|dinheiro|reais|real|orcamento|cartao|pix|mercado|uber|ifood|almoc\w*|jantar\w*|lanche|cafe|farmacia|aluguel|boleto|fatura|categoria\w*|lanc\w*|transac\w*|expense\w*|income|spent|spend|money|bill|bills|balance|budget|categor\w*|transaction\w*)\b|r\$\s*\d|\d+(?:[.,]\d+)?\s*(?:reais|real|contos?)\b/;
const EXERCISES_RE =
  /\b(trein\w*|serie|series|repetic\w*|reps?|cargas?|quilos?|supin\w*|agach\w*|terra|stiff|remad\w*|puxad\w*|rosca|triceps|biceps|ombro\w*|peito|costas|perna\w*|gluteo\w*|panturrilha\w*|abdomen|cardio|academia|barra|halter\w*|polia|crucifix\w*|desenvolv\w*|elevac\w*|leg\s*press|gym|workout\w*|exercis\w*|exercic\w*|recorde\w*|prs?|rpe|loguei|logar|sets?)\b|\d+\s*(?:kg|x\s*\d+|reps?)\b|\bfiz\s+\d+/;
// Ações genéricas sem domínio explícito (ex.: "apaga isso", "conclui a primeira").
const GENERIC_ITEM_ACTION_RE =
  /\b(apag\w*|delet\w*|remov\w*|exclu\w*|edit\w*|mud\w*|alter\w*|conclu\w*|finaliz\w*|marc\w*|delete|remove|edit|update|complete|finish|mark|done)\b/;
// Perguntas amplas de organização do dia/semana.
const OVERVIEW_RE =
  /\b(o que (?:eu )?tenho|como (?:est[ao]|ta) (?:minha|meu)|meu dia|minha semana|organiz\w*|resumo|overview|what do i have|my day|my week|pending)\b/;

function matchScopes(text: string): ContextScopes {
  const norm = normalizeForMatch(text);
  if (UUID_RE.test(norm)) return { ...ALL_SCOPES };

  const goals = GOALS_RE.test(norm);
  const tasks = TASKS_RE.test(norm);
  const finance = FINANCE_RE.test(norm);
  const exercises = EXERCISES_RE.test(norm);

  if (goals || tasks || finance || exercises) {
    return { goals, tasks, finance, exercises };
  }
  if (GENERIC_ITEM_ACTION_RE.test(norm) || OVERVIEW_RE.test(norm)) {
    return { goals: true, tasks: true, finance: false, exercises: false };
  }
  return { ...NO_SCOPES };
}

function hasAnyScope(s: ContextScopes): boolean {
  return s.goals || s.tasks || s.finance || s.exercises;
}

/**
 * Detecta quais catálogos com UUID precisam entrar no contexto deste turno.
 * Olha primeiro a última mensagem do usuário; se ela não trouxer domínio (ex.:
 * continuação curta como "a primeira" ou "pode apagar"), herda dos 2 turnos
 * anteriores para não perder UUIDs em fluxos multi-turno.
 */
export function detectContextScopes(history: ChatMessage[]): ContextScopes {
  let lastUserIdx = -1;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }
  if (lastUserIdx < 0) return { ...NO_SCOPES };

  const lastUserNorm = normalizeForMatch(history[lastUserIdx].content.trim());
  if (PURE_GREETING_RE.test(lastUserNorm)) return { ...NO_SCOPES };

  const direct = matchScopes(lastUserNorm);
  if (hasAnyScope(direct)) return direct;

  // Continuação sem palavra-chave explícita: verifica até 2 mensagens anteriores.
  const prevWindow = history
    .slice(Math.max(0, lastUserIdx - 2), lastUserIdx)
    .map((m) => m.content)
    .join("\n");
  if (!prevWindow) return { ...NO_SCOPES };
  return matchScopes(prevWindow);
}

export async function buildMetasContext(
  ctx: ToubeCtx,
  locale: ToubeLocale = "pt-BR",
  scopes: ContextScopes = ALL_SCOPES,
): Promise<{
  metasContext: string;
  exercises: { id: string; name: string; muscle_group: string | null }[];
}> {
  const L = CTX_LABELS[locale];
  const now = new Date();
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const agora = now.toLocaleTimeString("en-GB", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
  const diaSemana = now.toLocaleDateString(L.weekdayLocale, {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
  });
  const header = L.header(diaSemana, today, agora);

  if (!hasAnyScope(scopes)) {
    return {
      metasContext: `${header}\n${L.omitted}`,
      exercises: [],
    };
  }

  const [goalsRes, tasksRes, catsRes, exercisesRes] = await Promise.all([
    scopes.goals
      ? ctx.supabase
          .from("goals")
          .select("id, title, description, target_date")
          .eq("user_id", ctx.userId)
          .eq("status", "active")
          .order("sort_order")
          .limit(20)
      : Promise.resolve({ data: null }),
    scopes.tasks
      ? ctx.supabase
          .from("tasks")
          .select("id, title, due_date")
          .eq("user_id", ctx.userId)
          .eq("done", false)
          .order("created_at")
          .limit(30)
      : Promise.resolve({ data: null }),
    scopes.finance
      ? ctx.supabase
          .from("finance_categories")
          .select("id, name, kind")
          .eq("user_id", ctx.userId)
          .eq("archived", false)
          .limit(40)
      : Promise.resolve({ data: null }),
    scopes.exercises
      ? ctx.supabase
          .from("exercises")
          .select("id, name, muscle_group")
          .eq("user_id", ctx.userId)
          .limit(60)
      : Promise.resolve({ data: null }),
  ]);

  const goals = goalsRes.data;
  const tasks = tasksRes.data;
  const cats = catsRes.data;
  const exercises = exercisesRes.data ?? [];

  const blocks: string[] = [header];

  if (scopes.goals) {
    blocks.push(
      goals && goals.length > 0
        ? `${L.goals}\n${goals
            .map((g) => {
              const due = g.target_date ? `|${g.target_date}` : "";
              const desc = g.description ? `|${g.description.slice(0, 160)}` : "";
              return `${g.id}|${g.title}${due}${desc}`;
            })
            .join("\n")}`
        : L.noGoals,
    );
  }
  if (scopes.tasks && tasks && tasks.length > 0) {
    blocks.push(
      `${L.tasks}\n${tasks
        .map((t) => `${t.id}|${t.title}${t.due_date ? `|${t.due_date}` : ""}`)
        .join("\n")}`,
    );
  }
  if (scopes.finance && cats && cats.length > 0) {
    blocks.push(
      `${L.cats}\n${cats
        .map((c) => `${c.id}|${c.name}|${c.kind === "income" ? L.income : L.expense}`)
        .join("\n")}`,
    );
  }
  if (scopes.exercises && exercises.length > 0) {
    blocks.push(
      `${L.exercises}\n${exercises
        .map((e) => `${e.id}|${e.name}${e.muscle_group ? `|${e.muscle_group}` : ""}`)
        .join("\n")}`,
    );
  }

  return {
    metasContext: blocks.join("\n"),
    exercises,
  };
}

/**
 * Um turno completo: compacta se precisar, monta o contexto, chama o modelo,
 * corrige o nome do exercício e grava a resposta do assistente.
 * A mensagem do usuário já tem que estar gravada pelo chamador.
 */
export async function runToubeTurn(
  ctx: ToubeCtx,
  opts: {
    sessionId: string;
    excludeMessageId?: string;
    signal?: AbortSignal;
    onDelta?: (text: string) => void;
  },
): Promise<{ result: ToubeResult; assistantMessageId: string | null }> {
  // Idioma da conversa = o mesmo `profiles.locale` que manda no next-intl, então o
  // Toube fala a língua da interface — inclusive no Telegram, que não tem cookie.
  const { data: prof } = await ctx.supabase
    .from("profiles")
    .select("locale")
    .eq("id", ctx.userId)
    .single();
  const locale: ToubeLocale = prof?.locale === "en" ? "en" : "pt-BR";

  const sessionSummary = await compactIfNeeded(ctx, opts.sessionId, locale);

  // Histórico recente DESSA SESSÃO (o modelo só vê a conversa atual — anti-alucinação).
  let historyQuery = ctx.supabase
    .from("toube_messages")
    .select("role, content")
    .eq("user_id", ctx.userId)
    .eq("session_id", opts.sessionId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_WINDOW);
  if (opts.excludeMessageId) {
    historyQuery = historyQuery.neq("id", opts.excludeMessageId);
  }
  const { data: rows } = await historyQuery;
  const history = ((rows ?? []) as ChatMessage[]).reverse();

  // O resumo rolante entra como contexto de sistema ANTES da janela viva, então
  // o modelo mantém o fio mesmo depois da poda.
  const historyForModel: ChatMessage[] = sessionSummary
    ? [
        {
          role: "system",
          content:
            locale === "en"
              ? `[Summary of the conversation so far]\n${sessionSummary}`
              : `[Resumo da conversa até aqui]\n${sessionSummary}`,
        },
        ...history,
      ]
    : history;

  const scopes = detectContextScopes(history);
  const { metasContext, exercises: loadedExercises } = await buildMetasContext(ctx, locale, scopes);

  // ATENÇÃO: `ctx.supabase` NÃO é garantidamente o client de cookie. Na web é o
  // de RLS; no webhook do Telegram (que não tem cookie) é o ADMIN, service_role,
  // que bypassa RLS. Por isso toda consulta lá dentro filtra `user_id`
  // explicitamente — o RLS aqui é rede de proteção, não o filtro.
  const result = await toubeReply(
    historyForModel,
    metasContext,
    (tool, args) => executeToubeRead(ctx.supabase, ctx.userId, tool, args),
    locale,
    { signal: opts.signal, onDelta: opts.onDelta },
  );

  if (opts.signal?.aborted) throw opts.signal.reason ?? new Error("aborted");

  // logar_serie: o modelo às vezes casa o exercício ERRADO (chumba um id do
  // catálogo pra algo que a pessoa nem citou). O id é a fonte da verdade —
  // reescreve o nome exibido com o nome REAL do id pra confirmação ser honesta.
  // Se o id nem está no catálogo, marca pra barrar no execute.
  if (result.kind === "proposals" && result.proposals.some((p) => p.action === "logar_serie")) {
    let exercises = loadedExercises;
    if (!scopes.exercises) {
      // Fallback raro: o modelo emitiu logar_serie sem gatilho de treino no turno.
      const { data } = await ctx.supabase
        .from("exercises")
        .select("id, name, muscle_group")
        .eq("user_id", ctx.userId)
        .limit(60);
      exercises = data ?? [];
    }
    const exName = new Map(exercises.map((e) => [e.id, e.name]));
    for (const p of result.proposals) {
      if (p.action !== "logar_serie") continue;
      const real = exName.get(String(p.args.exercise_id));
      p.args.exercicio =
        real ??
        (locale === "en" ? "⚠️ exercise not in the catalog" : "⚠️ exercício fora do catálogo");
      if (!real) p.args.exercise_id = "";
    }
  }

  const { data: saved } = await ctx.supabase
    .from("toube_messages")
    .insert({
      user_id: ctx.userId,
      session_id: opts.sessionId,
      role: "assistant",
      content: result.text,
    })
    .select("id")
    .single();

  return { result, assistantMessageId: saved?.id ?? null };
}
