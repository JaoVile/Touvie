"use server";

import { todayBRTISO } from "@/lib/datetime";
import { SEED_CATEGORIES, reaisToCents } from "@/lib/finance";
import { syncPluggyForUser } from "@/lib/pluggy";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { defaultAccountId, saveTransactionCore } from "./core";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("unauthenticated");
  return { supabase, userId: user.id };
}

// --- SEED ----------------------------------------------------------

export async function seedDefaultCategories(): Promise<{ ok?: boolean; error?: string }> {
  const { supabase, userId } = await requireUser();
  const { data: existing } = await supabase
    .from("finance_categories")
    .select("id")
    .eq("user_id", userId)
    .limit(1);
  if (existing && existing.length > 0) return { error: "Você já tem categorias cadastradas" };

  const rows = SEED_CATEGORIES.map((c) => ({
    user_id: userId,
    name: c.name,
    kind: c.kind,
    emoji: c.emoji,
    color: c.color,
  }));
  const { error } = await supabase.from("finance_categories").insert(rows);
  if (error) return { error: error.message };
  revalidatePath("/financas");
  return { ok: true };
}

// --- CATEGORIES ----------------------------------------------------

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(60),
  kind: z.enum(["income", "expense"]),
  emoji: z.string().max(8).nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida")
    .nullable(),
});

export async function saveCategory(fd: FormData): Promise<{ ok?: boolean; error?: string }> {
  const parsed = categorySchema.safeParse({
    id: fd.get("id")?.toString() || undefined,
    name: fd.get("name")?.toString(),
    kind: fd.get("kind")?.toString(),
    emoji: fd.get("emoji")?.toString() || null,
    color: fd.get("color")?.toString() || null,
  });
  if (!parsed.success) return { error: parsed.error.errors[0]?.message };

  const { supabase, userId } = await requireUser();
  const payload = {
    user_id: userId,
    name: parsed.data.name,
    kind: parsed.data.kind,
    emoji: parsed.data.emoji,
    color: parsed.data.color,
  };
  const { error } = parsed.data.id
    ? await supabase.from("finance_categories").update(payload).eq("id", parsed.data.id)
    : await supabase.from("finance_categories").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/financas");
  return { ok: true };
}

export async function archiveCategory(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("finance_categories").update({ archived: true }).eq("id", id);
  revalidatePath("/financas");
}

// --- TRANSACTIONS --------------------------------------------------

export async function saveTransaction(fd: FormData): Promise<{ ok?: boolean; error?: string }> {
  const amountStr = (fd.get("amount")?.toString() ?? "").replace(",", ".");
  const amount = Number.parseFloat(amountStr);
  const ctx = await requireUser();
  const rawInst = Number.parseInt(fd.get("installments")?.toString() ?? "1", 10);
  const res = await saveTransactionCore(ctx, {
    id: fd.get("id")?.toString() || undefined,
    category_id: fd.get("category_id")?.toString() || null,
    amount: Number.isFinite(amount) ? amount : 0,
    kind: fd.get("kind")?.toString(),
    occurred_on: fd.get("occurred_on")?.toString(),
    description: fd.get("description")?.toString() || null,
    installments: Number.isInteger(rawInst) && rawInst >= 1 ? rawInst : 1,
  });
  if (res.error) return { error: res.error };
  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteTransaction(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("transactions").delete().eq("id", id);
  revalidatePath("/financas");
  revalidatePath("/");
}

export async function toggleTransactionExcluded(
  id: string,
  excluded: boolean,
): Promise<{ ok?: boolean; error?: string }> {
  if (!z.string().uuid().safeParse(id).success) return { error: "ID inválido" };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("transactions")
    .update({ exclude_from_totals: excluded })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) return { error: error.message };
  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true };
}

export async function previewSimilarCategoryChanges(
  description: string,
): Promise<{ count: number; error?: string }> {
  const pattern = description.trim();
  if (!pattern) return { count: 0 };
  const { supabase, userId } = await requireUser();
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .ilike("description", pattern);
  if (error) return { count: 0, error: error.message };
  return { count: count ?? 0 };
}

export async function applyCategoryToSimilar(
  description: string,
  categoryId: string | null,
): Promise<{ ok?: boolean; updated?: number; error?: string }> {
  const pattern = description.trim();
  if (!pattern) return { error: "Informe uma descrição para criar a regra." };
  if (categoryId && !z.string().uuid().safeParse(categoryId).success) {
    return { error: "Categoria inválida." };
  }
  const { supabase, userId } = await requireUser();
  const { data: updatedRows, error: updErr } = await supabase
    .from("transactions")
    .update({ category_id: categoryId })
    .eq("user_id", userId)
    .ilike("description", pattern)
    .select("id");
  if (updErr) return { error: updErr.message };

  await supabase.from("finance_category_rules").upsert(
    {
      user_id: userId,
      pattern: pattern.toLowerCase(),
      category_id: categoryId,
    },
    { onConflict: "user_id,pattern" },
  );

  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true, updated: (updatedRows ?? []).length };
}

const importRowSchema = z.object({
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amount_cents: z.number().int().positive(),
  kind: z.enum(["income", "expense"]),
  description: z.string().min(1).max(200),
});

export async function importStatementRows(
  rawRows: unknown[],
): Promise<{ ok?: boolean; imported?: number; skipped?: number; error?: string }> {
  const parsed = z.array(importRowSchema).min(1).max(500).safeParse(rawRows);
  if (!parsed.success) return { error: "Lista de lançamentos inválida." };

  const { supabase, userId } = await requireUser();
  const rows = parsed.data;
  const dates = rows.map((r) => r.occurred_on).sort();
  const minDate = dates[0];
  const maxDate = dates[dates.length - 1];

  const [existingRes, rulesRes, accountId] = await Promise.all([
    supabase
      .from("transactions")
      .select("occurred_on, amount_cents, description")
      .eq("user_id", userId)
      .gte("occurred_on", minDate)
      .lte("occurred_on", maxDate),
    supabase.from("finance_category_rules").select("pattern, category_id").eq("user_id", userId),
    defaultAccountId({ supabase, userId }),
  ]);

  const seen = new Set(
    (existingRes.data ?? []).map(
      (t) => `${t.occurred_on}|${t.amount_cents}|${(t.description ?? "").trim().toLowerCase()}`,
    ),
  );
  const rules = rulesRes.data ?? [];

  const toInsert = [];
  let skipped = 0;
  for (const r of rows) {
    const key = `${r.occurred_on}|${r.amount_cents}|${r.description.trim().toLowerCase()}`;
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    const descLower = r.description.toLowerCase();
    const rule = rules.find((rl) => rl.category_id && rl.pattern && descLower.includes(rl.pattern));
    toInsert.push({
      user_id: userId,
      account_id: accountId,
      category_id: rule?.category_id ?? null,
      amount_cents: r.amount_cents,
      kind: r.kind,
      occurred_on: r.occurred_on,
      description: r.description.trim(),
      is_recurring: false,
      recurrence_rule: null,
      reminder_enabled: false,
    });
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from("transactions").insert(toInsert);
    if (error) return { error: error.message };
  }

  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true, imported: toInsert.length, skipped };
}

export async function syncPluggyNow(): Promise<{
  ok?: boolean;
  imported?: number;
  skipped?: number;
  accountsSynced?: number;
  warnings?: string[];
  error?: string;
}> {
  const { supabase, userId } = await requireUser();
  try {
    const accountId = await defaultAccountId({ supabase, userId });
    const res = await syncPluggyForUser(supabase, userId, accountId, 30);
    revalidatePath("/financas");
    revalidatePath("/");
    return {
      ok: true,
      imported: res.imported,
      skipped: res.skipped,
      accountsSynced: res.accountsSynced,
      warnings: res.errors.length ? res.errors : undefined,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao sincronizar Pluggy." };
  }
}

/**
 * Apaga VÁRIOS lançamentos de uma vez (seleção em lote na aba Lançamentos —
 * limpar lixo de import). Valida os ids, limita o lote e escopa por user_id
 * (além do RLS). Deletar mexe no saldo (a view soma as transações).
 */
export async function deleteTransactions(
  ids: string[],
): Promise<{ ok?: boolean; error?: string; deleted?: number }> {
  const valid = [...new Set(ids)].filter((id) => z.string().uuid().safeParse(id).success);
  if (!valid.length) return { error: "Nada selecionado." };
  if (valid.length > 200) return { error: "Muitos de uma vez (máx 200)." };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .in("id", valid)
    .eq("user_id", userId);
  if (error) return { error: error.message };
  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true, deleted: valid.length };
}

/**
 * Ajusta o saldo TOTAL pela realidade: o usuário digita quanto tem de fato e
 * geramos um lançamento de ajuste (receita ou despesa) do tamanho da diferença
 * entre o real e o total calculado. Sem categoria; entra no total como qualquer
 * lançamento.
 */
export async function adjustTotalBalance(
  realReais: number,
): Promise<{ ok?: boolean; error?: string }> {
  if (!Number.isFinite(realReais)) return { error: "Valor inválido" };

  const { supabase, userId } = await requireUser();
  const { data: bals } = await supabase
    .from("finance_account_balances")
    .select("current_cents")
    .eq("user_id", userId);
  const totalCents = (bals ?? []).reduce((s, b) => s + (b.current_cents as number), 0);

  const deltaCents = reaisToCents(realReais) - totalCents;
  if (deltaCents === 0) return { ok: true };

  const accountId = await defaultAccountId({ supabase, userId });
  const { error } = await supabase.from("transactions").insert({
    user_id: userId,
    account_id: accountId,
    category_id: null,
    amount_cents: Math.abs(deltaCents),
    kind: deltaCents > 0 ? "income" : "expense",
    occurred_on: todayBRTISO(),
    description: "Ajuste de saldo",
    is_recurring: false,
    recurrence_rule: null,
    reminder_enabled: false,
  });
  if (error) return { error: error.message };
  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true };
}

/**
 * Zera as MOVIMENTAÇÕES financeiras do usuário — apaga lançamentos, contas a
 * pagar e caixinhas. Mantém o SETUP (categorias e contas/carteira). Com isso o
 * saldo (derivado dos lançamentos) e o "a pagar" voltam a zero, e o gráfico
 * esvazia. Útil pra limpar dados de teste e começar do zero.
 */
export async function resetFinances(): Promise<{ ok?: boolean; error?: string }> {
  const { supabase, userId } = await requireUser();

  // Lançamentos primeiro (alguns referenciam bill_id), depois contas e caixinhas.
  const tx = await supabase.from("transactions").delete().eq("user_id", userId);
  if (tx.error) return { error: tx.error.message };
  const bills = await supabase.from("bills").delete().eq("user_id", userId);
  if (bills.error) return { error: bills.error.message };
  const env = await supabase.from("budget_envelopes").delete().eq("user_id", userId);
  if (env.error) return { error: env.error.message };

  revalidatePath("/financas");
  revalidatePath("/");
  return { ok: true };
}

// --- BILLS ---------------------------------------------------------

const billSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1, "Título obrigatório").max(120),
  amount: z.number().positive("Valor deve ser maior que zero"),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  recurrence_rule: z.string().nullable(),
  category_id: z.string().uuid().nullable(),
  notes: z.string().max(300).nullable(),
});

export async function saveBill(fd: FormData): Promise<{ ok?: boolean; error?: string }> {
  const amountStr = (fd.get("amount")?.toString() ?? "").replace(",", ".");
  const amount = Number.parseFloat(amountStr);
  const parsed = billSchema.safeParse({
    id: fd.get("id")?.toString() || undefined,
    title: fd.get("title")?.toString(),
    amount: Number.isFinite(amount) ? amount : 0,
    due_date: fd.get("due_date")?.toString(),
    recurrence_rule: fd.get("recurrence_rule")?.toString() || null,
    category_id: fd.get("category_id")?.toString() || null,
    notes: fd.get("notes")?.toString() || null,
  });
  if (!parsed.success) return { error: parsed.error.errors[0]?.message };

  const { supabase, userId } = await requireUser();
  const payload = {
    user_id: userId,
    title: parsed.data.title,
    amount_cents: reaisToCents(parsed.data.amount),
    due_date: parsed.data.due_date,
    recurrence_rule: parsed.data.recurrence_rule,
    category_id: parsed.data.category_id,
    notes: parsed.data.notes,
  };
  const { error } = parsed.data.id
    ? await supabase.from("bills").update(payload).eq("id", parsed.data.id)
    : await supabase.from("bills").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/financas");
  return { ok: true };
}

/**
 * Marca/desmarca uma conta como paga. Ao pagar, cria a despesa real (linkada via
 * `bill_id`) que abate o saldo total — sem perguntar de onde sai, pois o total é
 * único. Ao desmarcar, remove a despesa linkada. Idempotente.
 */
export async function toggleBillPaid(id: string, paid: boolean): Promise<void> {
  const { supabase, userId } = await requireUser();

  if (!paid) {
    await supabase.from("transactions").delete().eq("user_id", userId).eq("bill_id", id);
    await supabase.from("bills").update({ paid_at: null }).eq("id", id);
    revalidatePath("/financas");
    revalidatePath("/");
    return;
  }

  await supabase.from("bills").update({ paid_at: new Date().toISOString() }).eq("id", id);

  const { data: bill } = await supabase
    .from("bills")
    .select("title, amount_cents, category_id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (bill) {
    const { data: existing } = await supabase
      .from("transactions")
      .select("id")
      .eq("user_id", userId)
      .eq("bill_id", id)
      .limit(1);
    if (!existing || existing.length === 0) {
      const accountId = await defaultAccountId({ supabase, userId });
      await supabase.from("transactions").insert({
        user_id: userId,
        account_id: accountId,
        category_id: bill.category_id,
        amount_cents: bill.amount_cents,
        kind: "expense",
        occurred_on: todayBRTISO(),
        description: bill.title,
        is_recurring: false,
        recurrence_rule: null,
        reminder_enabled: false,
        bill_id: id,
      });
    }
  }

  revalidatePath("/financas");
  revalidatePath("/");
}

export async function deleteBill(id: string): Promise<void> {
  const { supabase } = await requireUser();
  await supabase.from("bills").delete().eq("id", id);
  revalidatePath("/financas");
}

// --- BUDGET ENVELOPES (Caixinhas) ----------------------------------

const envelopeSchema = z.object({
  id: z.string().uuid().optional(),
  category_id: z.string().uuid().nullable(),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido"),
  limit: z.number().positive("Limite deve ser maior que zero"),
  name: z.string().min(1, "Nome obrigatório").max(60),
  emoji: z.string().max(8).nullable(),
  color: z.string().nullable(),
});

export async function saveEnvelope(fd: FormData): Promise<{ ok?: boolean; error?: string }> {
  const limitStr = (fd.get("limit")?.toString() ?? "").replace(",", ".");
  const limit = Number.parseFloat(limitStr);
  const parsed = envelopeSchema.safeParse({
    id: fd.get("id")?.toString() || undefined,
    category_id: fd.get("category_id")?.toString() || null,
    month: fd.get("month")?.toString(),
    limit: Number.isFinite(limit) ? limit : 0,
    name: fd.get("name")?.toString(),
    emoji: fd.get("emoji")?.toString() || null,
    color: fd.get("color")?.toString() || null,
  });
  if (!parsed.success) return { error: parsed.error.errors[0]?.message };

  const { supabase, userId } = await requireUser();
  const payload = {
    user_id: userId,
    category_id: parsed.data.category_id,
    month: parsed.data.month,
    limit_cents: reaisToCents(parsed.data.limit),
    name: parsed.data.name,
    emoji: parsed.data.emoji,
    color: parsed.data.color,
  };
  const { error } = parsed.data.id
    ? await supabase.from("budget_envelopes").update(payload).eq("id", parsed.data.id)
    : await supabase.from("budget_envelopes").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/financas");
  return { ok: true };
}

export async function deleteEnvelope(id: string): Promise<void> {
  const { supabase } = await requireUser();
  await supabase.from("budget_envelopes").delete().eq("id", id);
  revalidatePath("/financas");
}
