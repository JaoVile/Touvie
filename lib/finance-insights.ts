export type InsightTx = {
  id: string;
  description: string | null;
  amount_cents: number;
  occurred_on: string; // YYYY-MM-DD
  kind: "income" | "expense";
  exclude_from_totals?: boolean | null;
  installment_total?: number | null;
};

export type DuplicateAlert = {
  key: string;
  label: string;
  amountCents: number;
  dates: string[];
};

export type SubscriptionAlert = {
  key: string;
  label: string;
  amountCents: number;
  monthsCount: number;
  lastDate: string;
};

function normalizeMerchant(desc: string | null): string {
  if (!desc) return "";
  return desc
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function daysBetweenISO(a: string, b: string): number {
  const ta = Date.parse(`${a}T12:00:00Z`);
  const tb = Date.parse(`${b}T12:00:00Z`);
  return Math.abs(Math.round((tb - ta) / 86_400_000));
}

/**
 * Detecta possíveis cobranças duplicadas: mesma descrição + mesmo valor em até
 * 3 dias de distância (ignora parcelas e itens ocultados dos totais).
 */
export function detectDuplicateExpenses(txs: InsightTx[]): DuplicateAlert[] {
  const byKey = new Map<string, InsightTx[]>();
  for (const t of txs) {
    if (t.kind !== "expense") continue;
    if (t.exclude_from_totals) continue;
    if (t.installment_total && t.installment_total > 1) continue;
    const norm = normalizeMerchant(t.description);
    if (!norm) continue;
    const key = `${norm}|${t.amount_cents}`;
    const arr = byKey.get(key) ?? [];
    arr.push(t);
    byKey.set(key, arr);
  }

  const alerts: DuplicateAlert[] = [];
  for (const [key, list] of byKey.entries()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => (a.occurred_on < b.occurred_on ? -1 : 1));
    const dupDates = new Set<string>();
    for (let i = 1; i < sorted.length; i++) {
      if (daysBetweenISO(sorted[i - 1].occurred_on, sorted[i].occurred_on) <= 3) {
        dupDates.add(sorted[i - 1].occurred_on);
        dupDates.add(sorted[i].occurred_on);
      }
    }
    if (dupDates.size > 0) {
      alerts.push({
        key,
        label: sorted[0].description?.trim() || "Despesa",
        amountCents: sorted[0].amount_cents,
        dates: Array.from(dupDates).sort(),
      });
    }
  }
  return alerts.sort((a, b) => b.amountCents - a.amountCents);
}

/**
 * Detecta prováveis assinaturas recorrentes: mesma descrição + mesmo valor em
 * pelo menos 2 meses distintos na janela informada.
 */
export function detectRecurringSubscriptions(txs: InsightTx[]): SubscriptionAlert[] {
  const byKey = new Map<string, InsightTx[]>();
  for (const t of txs) {
    if (t.kind !== "expense") continue;
    if (t.exclude_from_totals) continue;
    if (t.installment_total && t.installment_total > 1) continue;
    const norm = normalizeMerchant(t.description);
    if (!norm) continue;
    const key = `${norm}|${t.amount_cents}`;
    const arr = byKey.get(key) ?? [];
    arr.push(t);
    byKey.set(key, arr);
  }

  const subs: SubscriptionAlert[] = [];
  for (const [key, list] of byKey.entries()) {
    const months = new Set(list.map((t) => t.occurred_on.slice(0, 7)));
    if (months.size < 2) continue;
    const sorted = [...list].sort((a, b) => (a.occurred_on < b.occurred_on ? 1 : -1));
    subs.push({
      key,
      label: sorted[0].description?.trim() || "Assinatura",
      amountCents: sorted[0].amount_cents,
      monthsCount: months.size,
      lastDate: sorted[0].occurred_on,
    });
  }
  return subs.sort((a, b) => b.amountCents - a.amountCents);
}
