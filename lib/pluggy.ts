import type { SupabaseClient } from "@supabase/supabase-js";

const PLUGGY_BASE_URL = "https://api.pluggy.ai";

export type PluggyConfig = {
  clientId: string;
  clientSecret: string;
  itemIds: string[];
};

export type PluggyAccount = {
  id: string;
  itemId: string;
  type: string;
  subtype?: string;
  name: string;
  balance: number;
  currencyCode?: string;
};

export type PluggyTransaction = {
  id: string;
  accountId: string;
  description: string;
  descriptionRaw?: string;
  amount: number;
  date: string;
  type?: "DEBIT" | "CREDIT" | string;
  status?: string;
  creditCardMetadata?: {
    installmentNumber?: number | null;
    totalInstallments?: number | null;
  } | null;
};

export type PluggySyncResult = {
  accountsSynced: number;
  imported: number;
  skipped: number;
  errors: string[];
};

export function getPluggyConfig(): PluggyConfig | null {
  const clientId = process.env.PLUGGY_CLIENT_ID?.trim();
  const clientSecret = process.env.PLUGGY_CLIENT_SECRET?.trim();
  const rawItems = process.env.PLUGGY_ITEM_IDS?.trim() ?? process.env.PLUGGY_ITEM_ID?.trim() ?? "";
  const itemIds = rawItems
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!clientId || !clientSecret || itemIds.length === 0) return null;
  return { clientId, clientSecret, itemIds };
}

export function isPluggyConfigured(): boolean {
  return getPluggyConfig() !== null;
}

export async function createPluggyApiKey(clientId: string, clientSecret: string): Promise<string> {
  const res = await fetch(`${PLUGGY_BASE_URL}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, clientSecret }),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Pluggy auth falhou (${res.status}). Verifique Client ID e Client Secret.`);
  }
  const data = (await res.json()) as { apiKey?: string };
  if (!data.apiKey) throw new Error("Pluggy auth não retornou apiKey.");
  return data.apiKey;
}

export async function createPluggyConnectToken(options?: {
  clientUserId?: string;
  itemId?: string;
  avoidDuplicates?: boolean;
}): Promise<string> {
  const clientId = process.env.PLUGGY_CLIENT_ID?.trim();
  const clientSecret = process.env.PLUGGY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Pluggy não configurado. Defina PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET.");
  }

  const apiKey = await createPluggyApiKey(clientId, clientSecret);
  const body: Record<string, unknown> = {};
  if (options?.itemId) body.itemId = options.itemId;
  if (options?.clientUserId || options?.avoidDuplicates !== undefined) {
    body.options = {
      ...(options.clientUserId ? { clientUserId: options.clientUserId } : {}),
      ...(options.avoidDuplicates !== undefined
        ? { avoidDuplicates: options.avoidDuplicates }
        : {}),
    };
  }

  const res = await fetch(`${PLUGGY_BASE_URL}/connect_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": apiKey,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Pluggy connect_token falhou (${res.status}).`);
  }
  const data = (await res.json()) as { accessToken?: string };
  if (!data.accessToken) throw new Error("Pluggy connect_token não retornou accessToken.");
  return data.accessToken;
}

export async function fetchPluggyAccounts(
  apiKey: string,
  itemId: string,
): Promise<PluggyAccount[]> {
  const url = `${PLUGGY_BASE_URL}/accounts?itemId=${encodeURIComponent(itemId)}`;
  const res = await fetch(url, {
    headers: { "X-API-KEY": apiKey },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Pluggy accounts falhou para item ${itemId} (${res.status}).`);
  }
  const data = (await res.json()) as { results?: PluggyAccount[] };
  return data.results ?? [];
}

export async function fetchPluggyTransactions(
  apiKey: string,
  accountId: string,
  fromISO: string,
  toISO: string,
): Promise<PluggyTransaction[]> {
  const out: PluggyTransaction[] = [];
  const params = new URLSearchParams({
    accountId,
    dateFrom: fromISO,
    dateTo: toISO,
  });
  let nextPath: string | null = `?${params.toString()}`;
  const maxPages = 15;
  let pages = 0;

  while (nextPath && pages < maxPages) {
    pages += 1;
    const url = nextPath.startsWith("http")
      ? nextPath
      : `${PLUGGY_BASE_URL}/v2/transactions${nextPath.startsWith("?") ? nextPath : `?${nextPath}`}`;
    const res = await fetch(url, {
      headers: { "X-API-KEY": apiKey },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Pluggy v2/transactions falhou para conta ${accountId} (${res.status}).`);
    }
    const data = (await res.json()) as {
      results?: PluggyTransaction[];
      next?: string | null;
    };
    const batch = data.results ?? [];
    out.push(...batch);
    nextPath = typeof data.next === "string" && data.next.trim() ? data.next.trim() : null;
    if (batch.length === 0) break;
  }

  return out;
}

const EXCLUDE_PATTERNS = [
  "joao marcos",
  "joão marcos",
  "resgate rdb",
  "aplicacao rdb",
  "aplicação rdb",
  "dinheiro retirado",
  "dinheiro guardado",
  "pagamento de fatura",
  "pagamento recebido",
  "devolucao de pix",
  "devolução de pix",
];

function shouldExcludePluggyTransaction(description: string): boolean {
  const lower = description.toLowerCase();
  return EXCLUDE_PATTERNS.some((p) => lower.includes(p));
}

function parseInstallment(
  tx: PluggyTransaction,
  description: string,
): { installment_number: number | null; installment_total: number | null } {
  const metaNum = tx.creditCardMetadata?.installmentNumber;
  const metaTotal = tx.creditCardMetadata?.totalInstallments;
  if (
    typeof metaNum === "number" &&
    typeof metaTotal === "number" &&
    metaTotal > 1 &&
    metaNum >= 1 &&
    metaNum <= metaTotal
  ) {
    return { installment_number: metaNum, installment_total: metaTotal };
  }
  const match = description.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  if (match) {
    const n = Number.parseInt(match[1], 10);
    const t = Number.parseInt(match[2], 10);
    if (t > 1 && t <= 48 && n >= 1 && n <= t) {
      return { installment_number: n, installment_total: t };
    }
  }
  return { installment_number: null, installment_total: null };
}

export function mapPluggyTransaction(
  tx: PluggyTransaction,
  accountName: string,
): {
  external_id: string;
  occurred_on: string;
  amount_cents: number;
  kind: "income" | "expense";
  description: string;
  exclude_from_totals: boolean;
  installment_number: number | null;
  installment_total: number | null;
} | null {
  const amountCents = Math.round(Math.abs(tx.amount) * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) return null;

  const occurredOn = (tx.date ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredOn)) return null;

  let kind: "income" | "expense";
  if (tx.type === "DEBIT") kind = "expense";
  else if (tx.type === "CREDIT") kind = "income";
  else kind = tx.amount < 0 ? "expense" : "income";

  const rawDesc = (
    tx.description ||
    tx.descriptionRaw ||
    accountName ||
    "Lançamento Pluggy"
  ).trim();
  const description = rawDesc.slice(0, 200);
  const { installment_number, installment_total } = parseInstallment(tx, description);

  return {
    external_id: `pluggy:${tx.id}`,
    occurred_on: occurredOn,
    amount_cents: amountCents,
    kind,
    description,
    exclude_from_totals: shouldExcludePluggyTransaction(description),
    installment_number,
    installment_total,
  };
}

function isoDateDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export async function syncPluggyForUser(
  supabase: SupabaseClient,
  userId: string,
  defaultAccountId: string,
  daysBack = 30,
): Promise<PluggySyncResult> {
  const config = getPluggyConfig();
  if (!config) {
    throw new Error(
      "Pluggy não configurado. Defina PLUGGY_CLIENT_ID, PLUGGY_CLIENT_SECRET e PLUGGY_ITEM_IDS.",
    );
  }

  const fromISO = isoDateDaysAgo(daysBack);
  const toISO = new Date().toISOString().slice(0, 10);
  const apiKey = await createPluggyApiKey(config.clientId, config.clientSecret);

  const mapped: Array<NonNullable<ReturnType<typeof mapPluggyTransaction>>> = [];
  const accountRows: Array<{
    user_id: string;
    external_account_id: string;
    item_id: string;
    name: string;
    account_type: string;
    balance_cents: number;
    currency_code: string;
    synced_at: string;
  }> = [];
  const syncedAt = new Date().toISOString();
  let accountsSynced = 0;
  const errors: string[] = [];

  for (const itemId of config.itemIds) {
    try {
      const accounts = await fetchPluggyAccounts(apiKey, itemId);
      for (const acc of accounts) {
        accountsSynced += 1;
        accountRows.push({
          user_id: userId,
          external_account_id: acc.id,
          item_id: itemId,
          name: (acc.name || "Conta Pluggy").slice(0, 120),
          account_type: (acc.type || "BANK").slice(0, 40),
          balance_cents: Number.isFinite(acc.balance) ? Math.round(acc.balance * 100) : 0,
          currency_code: (acc.currencyCode || "BRL").slice(0, 8),
          synced_at: syncedAt,
        });
        try {
          const txs = await fetchPluggyTransactions(apiKey, acc.id, fromISO, toISO);
          for (const tx of txs) {
            if (tx.status === "PENDING") continue;
            const row = mapPluggyTransaction(tx, acc.name);
            if (row) mapped.push(row);
          }
        } catch (err) {
          errors.push(err instanceof Error ? err.message : `Erro ao ler transações de ${acc.name}`);
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : `Erro ao ler item ${itemId}`);
    }
  }

  if (accountRows.length > 0) {
    const { error: accErr } = await supabase
      .from("pluggy_accounts")
      .upsert(accountRows, { onConflict: "user_id,external_account_id" });
    if (accErr) {
      errors.push(`Erro ao salvar saldos das contas: ${accErr.message}`);
    }
  }

  if (mapped.length === 0) {
    return { accountsSynced, imported: 0, skipped: 0, errors };
  }

  const dates = mapped.map((r) => r.occurred_on).sort();
  const minDate = dates[0];
  const maxDate = dates[dates.length - 1];

  const [existingRes, rulesRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("external_id, occurred_on, amount_cents, description")
      .eq("user_id", userId)
      .gte("occurred_on", minDate)
      .lte("occurred_on", maxDate),
    supabase.from("finance_category_rules").select("pattern, category_id").eq("user_id", userId),
  ]);

  const seenExternal = new Set<string>();
  const seenKey = new Set<string>();
  for (const t of existingRes.data ?? []) {
    if (t.external_id) seenExternal.add(String(t.external_id));
    seenKey.add(
      `${t.occurred_on}|${t.amount_cents}|${String(t.description ?? "")
        .trim()
        .toLowerCase()}`,
    );
  }

  const rules = (rulesRes.data ?? []) as Array<{ pattern: string; category_id: string | null }>;
  const toInsert = [];
  let skipped = 0;

  for (const r of mapped) {
    const key = `${r.occurred_on}|${r.amount_cents}|${r.description.trim().toLowerCase()}`;
    if (seenExternal.has(r.external_id) || seenKey.has(key)) {
      skipped += 1;
      continue;
    }
    seenExternal.add(r.external_id);
    seenKey.add(key);

    const descLower = r.description.toLowerCase();
    const rule = rules.find((rl) => rl.category_id && rl.pattern && descLower.includes(rl.pattern));

    toInsert.push({
      user_id: userId,
      account_id: defaultAccountId,
      category_id: rule?.category_id ?? null,
      amount_cents: r.amount_cents,
      kind: r.kind,
      occurred_on: r.occurred_on,
      description: r.description,
      external_id: r.external_id,
      exclude_from_totals: r.exclude_from_totals,
      installment_number: r.installment_number,
      installment_total: r.installment_total,
      is_recurring: false,
      recurrence_rule: null,
      reminder_enabled: false,
    });
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from("transactions").insert(toInsert);
    if (error) throw new Error(error.message);
  }

  return { accountsSynced, imported: toInsert.length, skipped, errors };
}
