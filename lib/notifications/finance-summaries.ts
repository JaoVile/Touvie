import type { createAdminClient } from "@/lib/supabase/admin";
import { formatBRL } from "@/lib/utils";

type AdminClient = ReturnType<typeof createAdminClient>;

function shiftISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function prevMonthRange(today: string): { start: string; end: string; label: string } {
  const [y, m] = today.split("-").map(Number);
  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  const start = `${prevYear}-${String(prevMonth).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const end = `${prevYear}-${String(prevMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end, label: `${String(prevMonth).padStart(2, "0")}/${prevYear}` };
}

function deltaLabel(cur: number, prev: number): string {
  if (prev <= 0) return "";
  const diff = cur - prev;
  const pct = Math.round((diff / prev) * 100);
  const sign = diff > 0 ? "+" : "";
  return ` (${sign}${formatBRL(diff)}, ${sign}${pct}% vs mês anterior)`;
}

export async function openVieSummaryThread(
  admin: AdminClient,
  userId: string,
  title: string,
  content: string,
): Promise<string | null> {
  const { data: session, error: sErr } = await admin
    .from("toube_sessions")
    .insert({ user_id: userId, title })
    .select("id")
    .single();
  if (sErr || !session) return null;

  await admin.from("toube_messages").insert({
    user_id: userId,
    session_id: session.id,
    role: "assistant",
    content,
  });
  return session.id as string;
}

export async function buildMonthlyComparisonText(
  admin: AdminClient,
  userId: string,
  today: string,
): Promise<{ title: string; text: string } | null> {
  const curStart = `${today.slice(0, 7)}-01`;
  const prev = prevMonthRange(today);

  const [curRes, prevRes, catRes] = await Promise.all([
    admin
      .from("transactions")
      .select("amount_cents, kind, category_id")
      .eq("user_id", userId)
      .eq("is_recurring", false)
      .eq("exclude_from_totals", false)
      .gte("occurred_on", curStart)
      .lte("occurred_on", today),
    admin
      .from("transactions")
      .select("amount_cents, kind")
      .eq("user_id", userId)
      .eq("is_recurring", false)
      .eq("exclude_from_totals", false)
      .gte("occurred_on", prev.start)
      .lte("occurred_on", prev.end),
    admin.from("finance_categories").select("id, name, emoji").eq("user_id", userId),
  ]);

  const curTxs = curRes.data ?? [];
  if (curTxs.length === 0) return null;

  let curIn = 0;
  let curOut = 0;
  const byCat = new Map<string, number>();
  for (const t of curTxs) {
    if (t.kind === "income") curIn += t.amount_cents;
    else {
      curOut += t.amount_cents;
      const key = t.category_id ?? "__none__";
      byCat.set(key, (byCat.get(key) ?? 0) + t.amount_cents);
    }
  }

  let prevIn = 0;
  let prevOut = 0;
  for (const t of prevRes.data ?? []) {
    if (t.kind === "income") prevIn += t.amount_cents;
    else prevOut += t.amount_cents;
  }

  const catMap = new Map((catRes.data ?? []).map((c) => [c.id, c]));
  const topCats = Array.from(byCat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, cents]) => {
      const cat = id === "__none__" ? null : catMap.get(id);
      const label = cat ? `${cat.emoji ? `${cat.emoji} ` : ""}${cat.name}` : "Sem categoria";
      return `• ${label}: ${formatBRL(cents)}`;
    });

  const curNet = curIn - curOut;
  const monthLabel = `${today.slice(5, 7)}/${today.slice(0, 4)}`;
  const lines = [
    `Resumo mensal — ${monthLabel}`,
    `• Entradas: ${formatBRL(curIn)}${deltaLabel(curIn, prevIn)}`,
    `• Saídas: ${formatBRL(curOut)}${deltaLabel(curOut, prevOut)}`,
    `• Saldo do mês: ${formatBRL(curNet)}`,
    ...(topCats.length ? ["", "Maiores categorias:", ...topCats] : []),
    "",
    "Se quiser detalhar alguma categoria ou parcela, é só responder aqui.",
  ];

  return { title: `Resumo mensal ${monthLabel}`, text: lines.join("\n") };
}

export async function buildWeeklySummaryText(
  admin: AdminClient,
  userId: string,
  today: string,
): Promise<{ title: string; text: string } | null> {
  const start = shiftISO(today, -6);

  const [txRes, catRes] = await Promise.all([
    admin
      .from("transactions")
      .select("amount_cents, kind, category_id")
      .eq("user_id", userId)
      .eq("is_recurring", false)
      .eq("exclude_from_totals", false)
      .gte("occurred_on", start)
      .lte("occurred_on", today),
    admin.from("finance_categories").select("id, name, emoji").eq("user_id", userId),
  ]);

  const txs = txRes.data ?? [];
  if (txs.length === 0) return null;

  let income = 0;
  let expense = 0;
  const byCat = new Map<string, number>();
  for (const t of txs) {
    if (t.kind === "income") income += t.amount_cents;
    else {
      expense += t.amount_cents;
      const key = t.category_id ?? "__none__";
      byCat.set(key, (byCat.get(key) ?? 0) + t.amount_cents);
    }
  }

  const catMap = new Map((catRes.data ?? []).map((c) => [c.id, c]));
  const topCats = Array.from(byCat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, cents]) => {
      const cat = id === "__none__" ? null : catMap.get(id);
      const label = cat ? `${cat.emoji ? `${cat.emoji} ` : ""}${cat.name}` : "Sem categoria";
      return `• ${label}: ${formatBRL(cents)}`;
    });

  const net = income - expense;
  const rangeLabel = `${start.slice(8, 10)}/${start.slice(5, 7)}–${today.slice(8, 10)}/${today.slice(5, 7)}`;
  const lines = [
    `Resumo semanal (${rangeLabel})`,
    `• Entradas: ${formatBRL(income)}`,
    `• Saídas: ${formatBRL(expense)}`,
    `• Saldo da semana: ${formatBRL(net)}`,
    ...(topCats.length ? ["", "Top 3 categorias:", ...topCats] : []),
    "",
    "Quer revisar algum gasto da semana? Responde aqui que eu detalho.",
  ];

  return { title: `Resumo semanal ${rangeLabel}`, text: lines.join("\n") };
}

const ANOMALY_MIN_CENTS = 20_000; // R$ 200,00 (conservador)
const ANOMALY_MULTIPLIER = 2;

export async function buildDailyAnomalyText(
  admin: AdminClient,
  userId: string,
  today: string,
): Promise<{ title: string; text: string } | null> {
  const histStart = shiftISO(today, -30);
  const histEnd = shiftISO(today, -1);

  const [todayRes, histRes] = await Promise.all([
    admin
      .from("transactions")
      .select("amount_cents, description")
      .eq("user_id", userId)
      .eq("kind", "expense")
      .eq("is_recurring", false)
      .eq("exclude_from_totals", false)
      .eq("occurred_on", today)
      .order("amount_cents", { ascending: false }),
    admin
      .from("transactions")
      .select("amount_cents")
      .eq("user_id", userId)
      .eq("kind", "expense")
      .eq("is_recurring", false)
      .eq("exclude_from_totals", false)
      .gte("occurred_on", histStart)
      .lte("occurred_on", histEnd),
  ]);

  const todayExpenses = todayRes.data ?? [];
  const hist = histRes.data ?? [];
  if (todayExpenses.length === 0 || hist.length === 0) return null;

  const avg = hist.reduce((s, r) => s + r.amount_cents, 0) / hist.length;
  const threshold = Math.max(ANOMALY_MIN_CENTS, Math.round(avg * ANOMALY_MULTIPLIER));
  const flagged = todayExpenses.filter((t) => t.amount_cents >= threshold);
  if (flagged.length === 0) return null;

  const lines = [
    `Alerta de gasto fora do padrão (${today.slice(8, 10)}/${today.slice(5, 7)})`,
    `Sua média dos últimos 30 dias foi ${formatBRL(Math.round(avg))} por lançamento.`,
    "",
    ...flagged.map((t) => `• ${t.description || "Despesa"}: ${formatBRL(t.amount_cents)}`),
    "",
    "Se for um gasto esperado ou transferência própria, você pode ocultar do somatório em /financas.",
  ];

  return { title: "Alerta financeiro do dia", text: lines.join("\n") };
}
