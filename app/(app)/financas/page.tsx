import { PageGlyphs } from "@/components/PageGlyphs";
import { Reveal } from "@/components/Reveal";
import { GlassCard } from "@/components/glass/GlassCard";
import { GradientHeader } from "@/components/glass/GradientHeader";
import { todayBRTISO } from "@/lib/datetime";
import { getUserClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { Wallet } from "lucide-react";
import { CaixinhasTab } from "./CaixinhasTab";
import { ContasTab } from "./ContasTab";
import { GraficosTab } from "./GraficosTab";
import { LancamentosTab } from "./LancamentosTab";
import { PrivacyEyeButton, PrivacyProvider } from "./PrivacyProvider";
import { ResumoStrip } from "./ResumoStrip";
import { SetupTab } from "./SetupTab";
import { type FinanceTab, Tabs } from "./Tabs";

export const dynamic = "force-dynamic";

type SP = Promise<{
  t?: string;
  m?: string;
  cat?: string;
  kind?: string;
  q?: string;
}>;

const VALID_TABS: FinanceTab[] = ["lancamentos", "contas", "caixinhas", "graficos", "setup"];

function isTab(x: string | undefined): x is FinanceTab {
  return !!x && (VALID_TABS as string[]).includes(x);
}

export default async function FinancasPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tab: FinanceTab = isTab(sp?.t) ? sp.t : "lancamentos";

  const supabase = await createClient();
  const userId = (await getUserClaims())!.sub;

  const today = todayBRTISO();
  const currentMonth = today.slice(0, 7); // YYYY-MM
  const selectedMonth = /^\d{4}-\d{2}$/.test(sp?.m ?? "") ? (sp!.m as string) : currentMonth;
  const spKind = sp?.kind;
  const filters = {
    categoryId: sp?.cat || null,
    kind: (spKind === "income" || spKind === "expense" ? spKind : null) as
      | "income"
      | "expense"
      | null,
    q: sp?.q?.trim() || null,
  };

  const curMonthStart = `${currentMonth}-01`;
  const curMonthEnd = new Date(
    Number.parseInt(currentMonth.slice(0, 4)),
    Number.parseInt(currentMonth.slice(5, 7)),
    0,
  )
    .toISOString()
    .slice(0, 10);

  const [categoriesRes, balancesRes, pendingBillsRes, monthTxRes, pluggyAccRes] = await Promise.all(
    [
      supabase
        .from("finance_categories")
        .select("id, name, kind, emoji, color, archived")
        .eq("user_id", userId)
        .eq("archived", false)
        .order("name"),
      supabase.from("finance_account_balances").select("current_cents").eq("user_id", userId),
      // "Fatura do mês": só conta o que vence até o fim do mês atual (mês corrente +
      // atrasadas). Parcelas futuras não inflam o valor.
      supabase
        .from("bills")
        .select("amount_cents")
        .eq("user_id", userId)
        .is("paid_at", null)
        .lte("due_date", curMonthEnd),
      supabase
        .from("transactions")
        .select("amount_cents, kind")
        .eq("user_id", userId)
        .eq("is_recurring", false)
        .eq("exclude_from_totals", false)
        .gte("occurred_on", curMonthStart)
        .lte("occurred_on", curMonthEnd),
      supabase.from("pluggy_accounts").select("account_type, balance_cents").eq("user_id", userId),
    ],
  );

  const categories = (categoriesRes.data ?? []) as Array<{
    id: string;
    name: string;
    kind: "income" | "expense";
    emoji: string | null;
    color: string | null;
    archived: boolean;
  }>;

  // Saldo total manual (fallback quando não há contas Pluggy).
  const saldoTotal = (balancesRes.data ?? []).reduce((s, b) => s + (b.current_cents as number), 0);
  const pluggyRows = pluggyAccRes.data ?? [];
  const pluggyBankRows = pluggyRows.filter((a) => a.account_type !== "CREDIT");
  const pluggyCreditRows = pluggyRows.filter((a) => a.account_type === "CREDIT");
  const hasPluggyBank = pluggyBankRows.length > 0;
  const emConta = hasPluggyBank
    ? pluggyBankRows.reduce((s, a) => s + (a.balance_cents as number), 0)
    : saldoTotal;
  const limiteComprometido = pluggyCreditRows.reduce((s, a) => s + (a.balance_cents as number), 0);
  const aPagar = (pendingBillsRes.data ?? []).reduce((s, b) => s + (b.amount_cents as number), 0);
  const monthTotals = (monthTxRes.data ?? []).reduce(
    (acc, t) => {
      if (t.kind === "income") acc.income += t.amount_cents as number;
      else acc.expense += t.amount_cents as number;
      return acc;
    },
    { income: 0, expense: 0 },
  );
  const sobraMes = monthTotals.income - monthTotals.expense;

  // Bills da aba Contas: mês atual + atrasadas.
  let bills: Array<{
    id: string;
    title: string;
    amount_cents: number;
    due_date: string;
    paid_at: string | null;
    recurrence_rule: string | null;
    category_id: string | null;
    notes: string | null;
  }> = [];
  if (tab === "contas") {
    const { data } = await supabase
      .from("bills")
      .select("id, title, amount_cents, due_date, paid_at, recurrence_rule, category_id, notes")
      .eq("user_id", userId)
      .order("due_date", { ascending: true });
    bills = data ?? [];
  }

  // Envelopes + gastos para a aba Caixinhas.
  let envelopes: Array<{
    id: string;
    name: string;
    emoji: string | null;
    category_id: string | null;
    month: string;
    limit_cents: number;
    spent_cents: number;
  }> = [];
  if (tab === "caixinhas") {
    const monthStart = `${selectedMonth}-01`;
    const monthEnd = new Date(
      Number.parseInt(selectedMonth.slice(0, 4)),
      Number.parseInt(selectedMonth.slice(5, 7)),
      0,
    )
      .toISOString()
      .slice(0, 10);

    const [envsRes, txsRes] = await Promise.all([
      supabase
        .from("budget_envelopes")
        .select("id, name, emoji, category_id, month, limit_cents")
        .eq("user_id", userId)
        .eq("month", selectedMonth),
      supabase
        .from("transactions")
        .select("category_id, amount_cents")
        .eq("user_id", userId)
        .eq("kind", "expense")
        .eq("exclude_from_totals", false)
        .gte("occurred_on", monthStart)
        .lte("occurred_on", monthEnd),
    ]);

    const spentByCategory: Record<string, number> = {};
    for (const tx of txsRes.data ?? []) {
      if (tx.category_id)
        spentByCategory[tx.category_id] = (spentByCategory[tx.category_id] ?? 0) + tx.amount_cents;
    }

    envelopes = (envsRes.data ?? []).map((e) => ({
      ...e,
      spent_cents: e.category_id ? (spentByCategory[e.category_id] ?? 0) : 0,
    }));
  }

  const subtitleByTab: Record<FinanceTab, string> = {
    lancamentos: "Saldo real, bancos conectados e fluxo do mês.",
    contas: "Fatura do mês, parcelas futuras e vencimentos.",
    caixinhas: "Orçamento por categoria — controle onde vai cada real.",
    graficos: "Pra onde o dinheiro está indo.",
    setup: "Saldo, regras e categorias.",
  };

  const noCategories = categories.length === 0;

  return (
    <PrivacyProvider>
      <PageGlyphs variant="finance" />
      <Reveal>
        <GradientHeader
          icon={Wallet}
          eyebrow="Dinheiro · Mês"
          title="Finanças"
          subtitle={subtitleByTab[tab]}
          action={<PrivacyEyeButton />}
        />
      </Reveal>
      {!noCategories ? (
        <ResumoStrip
          emConta={emConta}
          aPagar={aPagar}
          sobraMes={sobraMes}
          hasPluggyBank={hasPluggyBank}
          limiteComprometido={limiteComprometido}
        />
      ) : null}
      <Tabs current={tab} />

      {noCategories && !["setup", "contas", "caixinhas"].includes(tab) ? (
        <GlassCard>
          <p className="mb-3 text-sm" style={{ color: "var(--color-fg-muted)" }}>
            Você ainda não tem categorias. Vá para <strong>Setup</strong> e clique em "Carregar
            padrões" pra começar com um conjunto pronto em PT-BR.
          </p>
        </GlassCard>
      ) : tab === "lancamentos" ? (
        <LancamentosTab
          userId={userId}
          categories={categories}
          month={selectedMonth}
          filters={filters}
        />
      ) : tab === "contas" ? (
        <ContasTab bills={bills} categories={categories} today={today} />
      ) : tab === "caixinhas" ? (
        <CaixinhasTab envelopes={envelopes} categories={categories} currentMonth={selectedMonth} />
      ) : tab === "graficos" ? (
        <GraficosTab userId={userId} categories={categories} />
      ) : (
        <SetupTab saldoTotal={saldoTotal} categories={categories} />
      )}
    </PrivacyProvider>
  );
}
