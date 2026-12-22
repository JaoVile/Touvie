import { GlassCard } from "@/components/glass/GlassCard";
import { detectDuplicateExpenses, detectRecurringSubscriptions } from "@/lib/finance-insights";
import { isPluggyConfigured } from "@/lib/pluggy";
import { createClient } from "@/lib/supabase/server";
import { ImportStatementCard } from "./ImportStatementCard";
import { LancamentosFilters } from "./LancamentosFilters";
import { PluggySyncCard } from "./PluggySyncCard";
import { MaskedBRL } from "./PrivacyProvider";
import { SelectableLedger } from "./SelectableLedger";
import { TransactionForm } from "./TransactionForm";
import type { LedgerItem } from "./TransactionRow";

interface Category {
  id: string;
  name: string;
  kind: "income" | "expense";
  emoji: string | null;
  color: string | null;
}

interface Filters {
  categoryId: string | null;
  kind: "income" | "expense" | null;
  q: string | null;
}

interface Props {
  userId: string;
  categories: Category[];
  month: string; // YYYY-MM
  filters: Filters;
}

export async function LancamentosTab({ userId, categories, month, filters }: Props) {
  const supabase = await createClient();
  const [y, m] = month.split("-").map(Number);
  const monthStart = `${month}-01`;
  const monthEnd = new Date(y, m, 0).toISOString().slice(0, 10);

  let txQuery = supabase
    .from("transactions")
    .select(
      "id, amount_cents, kind, occurred_on, description, category_id, exclude_from_totals, installment_number, installment_total",
    )
    .eq("user_id", userId)
    .eq("is_recurring", false)
    .gte("occurred_on", monthStart)
    .lte("occurred_on", monthEnd)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters.categoryId) txQuery = txQuery.eq("category_id", filters.categoryId);
  if (filters.kind) txQuery = txQuery.eq("kind", filters.kind);
  if (filters.q) txQuery = txQuery.ilike("description", `%${filters.q}%`);

  const ninetyDaysAgo = new Date(Date.UTC(y, m - 1, 1 - 90)).toISOString().slice(0, 10);

  const [
    { data: txRows },
    { data: installmentRows },
    { data: insightRows },
    { data: pluggyAccountRows },
  ] = await Promise.all([
    txQuery,
    supabase
      .from("transactions")
      .select(
        "installment_group_id, description, amount_cents, occurred_on, installment_number, installment_total",
      )
      .eq("user_id", userId)
      .eq("exclude_from_totals", false)
      .not("installment_group_id", "is", null)
      .gt("installment_total", 1)
      .gte("occurred_on", monthStart)
      .order("occurred_on", { ascending: true }),
    supabase
      .from("transactions")
      .select(
        "id, description, amount_cents, occurred_on, kind, exclude_from_totals, installment_total",
      )
      .eq("user_id", userId)
      .eq("kind", "expense")
      .eq("is_recurring", false)
      .eq("exclude_from_totals", false)
      .gte("occurred_on", ninetyDaysAgo)
      .lte("occurred_on", monthEnd)
      .limit(1000),
    supabase
      .from("pluggy_accounts")
      .select("external_account_id, name, account_type, balance_cents, synced_at")
      .eq("user_id", userId)
      .order("name", { ascending: true }),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const totals = (txRows ?? []).reduce(
    (acc, t) => {
      if (t.exclude_from_totals) return acc;
      if (t.kind === "income") acc.income += t.amount_cents;
      else acc.expense += t.amount_cents;
      return acc;
    },
    { income: 0, expense: 0 },
  );
  const net = totals.income - totals.expense;

  const byDate = new Map<string, LedgerItem[]>();
  for (const t of txRows ?? []) {
    const cat = t.category_id ? categoryMap.get(t.category_id) : null;
    const arr = byDate.get(t.occurred_on) ?? [];
    arr.push({
      id: t.id,
      amount_cents: t.amount_cents,
      kind: t.kind as "income" | "expense",
      description: t.description,
      occurred_on: t.occurred_on,
      category_id: t.category_id,
      exclude_from_totals: Boolean(t.exclude_from_totals),
      installment_number: t.installment_number,
      installment_total: t.installment_total,
      category: cat ? { name: cat.name, emoji: cat.emoji, color: cat.color } : null,
    });
    byDate.set(t.occurred_on, arr);
  }
  const dates = Array.from(byDate.keys()).sort((a, b) => (a < b ? 1 : -1));
  const groups = dates.map((date) => ({ date, items: byDate.get(date) ?? [] }));
  const hasItems = (txRows ?? []).length > 0;
  const hasFilters = !!(filters.categoryId || filters.kind || filters.q);

  type InstallmentSummary = {
    groupId: string;
    label: string;
    current: number;
    total: number;
    monthlyCents: number;
    endMonth: string; // YYYY-MM
  };
  const groupMap = new Map<string, InstallmentSummary>();
  for (const r of installmentRows ?? []) {
    const gid = r.installment_group_id as string;
    const rowMonth = r.occurred_on.slice(0, 7);
    const existing = groupMap.get(gid);
    if (!existing) {
      groupMap.set(gid, {
        groupId: gid,
        label: r.description || "Compra parcelada",
        current: r.installment_number ?? 1,
        total: r.installment_total ?? 1,
        monthlyCents: r.amount_cents,
        endMonth: rowMonth,
      });
    } else {
      if (rowMonth > existing.endMonth) existing.endMonth = rowMonth;
      if (rowMonth === month) {
        existing.current = r.installment_number ?? existing.current;
        existing.monthlyCents = r.amount_cents;
      }
    }
  }
  const activeInstallments = Array.from(groupMap.values()).sort((a, b) =>
    a.endMonth < b.endMonth ? -1 : 1,
  );
  const reliefNextMonthCents = activeInstallments
    .filter((g) => g.endMonth === month)
    .reduce((s, g) => s + g.monthlyCents, 0);

  const duplicateAlerts = detectDuplicateExpenses(
    (insightRows ?? []).filter((r) => r.occurred_on >= monthStart),
  );
  const subscriptionAlerts = detectRecurringSubscriptions(insightRows ?? []);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="grid gap-4">
        <LancamentosFilters categories={categories} month={month} filters={filters} />

        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="Entrou" cents={totals.income} color="var(--color-success)" />
          <Stat label="Saiu" cents={totals.expense} color="var(--color-danger)" />
          <Stat
            label="Saldo do mês"
            cents={net}
            color={net >= 0 ? "var(--color-success)" : "var(--color-danger)"}
          />
        </div>

        <GlassCard>
          {!hasItems ? (
            <p className="text-sm" style={{ color: "var(--color-fg-muted)" }}>
              {hasFilters
                ? "Nenhum lançamento com esses filtros."
                : "Nenhum lançamento neste mês. Use o formulário ao lado pra adicionar."}
            </p>
          ) : (
            <SelectableLedger groups={groups} categories={categories} />
          )}
        </GlassCard>

        {activeInstallments.length > 0 ? (
          <GlassCard>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Minhas parcelas e quando terminam</h2>
              {reliefNextMonthCents > 0 ? (
                <span className="text-xs font-medium" style={{ color: "var(--color-success)" }}>
                  Alívio próximo mês: <MaskedBRL cents={reliefNextMonthCents} />
                </span>
              ) : null}
            </div>
            <ul className="space-y-2 text-xs">
              {activeInstallments.map((g) => (
                <li
                  key={g.groupId}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                  style={{ background: "var(--color-card)" }}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#f5f2ea]">{g.label}</div>
                    <div style={{ color: "var(--color-fg-subtle)" }}>
                      Parcela {g.current}/{g.total} · termina em{" "}
                      {g.endMonth.split("-").reverse().join("/")}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono" style={{ color: "var(--color-danger)" }}>
                    <MaskedBRL cents={g.monthlyCents} />
                    /mês
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>
        ) : null}

        {duplicateAlerts.length > 0 || subscriptionAlerts.length > 0 ? (
          <GlassCard>
            <h2 className="mb-2 text-sm font-semibold">Duplicatas e assinaturas</h2>
            <div className="space-y-3 text-xs">
              {duplicateAlerts.length > 0 ? (
                <div>
                  <p className="mb-1.5 font-medium" style={{ color: "var(--color-accent)" }}>
                    Possíveis cobranças duplicadas
                  </p>
                  <ul className="space-y-1.5">
                    {duplicateAlerts.map((d) => (
                      <li
                        key={d.key}
                        className="flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                        style={{ background: "var(--color-card)" }}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#f5f2ea]">{d.label}</div>
                          <div style={{ color: "var(--color-fg-subtle)" }}>
                            Repetida em{" "}
                            {d.dates
                              .map((dt) => dt.slice(5).split("-").reverse().join("/"))
                              .join(", ")}
                          </div>
                        </div>
                        <span
                          className="shrink-0 font-mono"
                          style={{ color: "var(--color-danger)" }}
                        >
                          <MaskedBRL cents={d.amountCents} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {subscriptionAlerts.length > 0 ? (
                <div>
                  <p className="mb-1.5 font-medium" style={{ color: "var(--color-fg-muted)" }}>
                    Assinaturas recorrentes (últimos 90 dias)
                  </p>
                  <ul className="space-y-1.5">
                    {subscriptionAlerts.slice(0, 8).map((s) => (
                      <li
                        key={s.key}
                        className="flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                        style={{ background: "var(--color-card)" }}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#f5f2ea]">{s.label}</div>
                          <div style={{ color: "var(--color-fg-subtle)" }}>
                            {s.monthsCount} meses seguidos · última{" "}
                            {s.lastDate.slice(5).split("-").reverse().join("/")}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono" style={{ color: "var(--color-fg)" }}>
                          <MaskedBRL cents={s.amountCents} />
                          /mês
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </GlassCard>
        ) : null}
      </div>

      <GlassCard className="lg:sticky lg:top-20 lg:self-start">
        <h2 className="mb-3 text-sm font-semibold">Novo lançamento</h2>
        <TransactionForm categories={categories} />
        <ImportStatementCard />
        <PluggySyncCard
          configured={isPluggyConfigured()}
          accounts={(pluggyAccountRows ?? []).map((a) => ({
            external_account_id: String(a.external_account_id),
            name: String(a.name),
            account_type: String(a.account_type),
            balance_cents: Number(a.balance_cents),
            synced_at: String(a.synced_at),
          }))}
        />
      </GlassCard>
    </div>
  );
}

function Stat({ label, cents, color }: { label: string; cents: number; color: string }) {
  return (
    <div
      className="rounded-xl p-3"
      style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
    >
      <div
        className="text-[10px] uppercase tracking-wide"
        style={{ color: "var(--color-fg-subtle)" }}
      >
        {label}
      </div>
      <div className="mt-0.5 font-mono text-lg" style={{ color }}>
        <MaskedBRL cents={cents} />
      </div>
    </div>
  );
}
