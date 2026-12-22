"use client";

import { DatePicker } from "@/components/DatePicker";
import { Select } from "@/components/Select";
import { type LucideIcon, TrendingDown, TrendingUp } from "lucide-react";
import { useState, useTransition } from "react";
import { applyCategoryToSimilar, previewSimilarCategoryChanges, saveTransaction } from "./actions";

interface Category {
  id: string;
  name: string;
  kind: "income" | "expense";
  emoji: string | null;
}

type Mode = "expense" | "income";

interface Props {
  categories: Category[];
  defaultValues?: {
    id?: string;
    category_id?: string | null;
    amount_cents?: number;
    kind?: "income" | "expense";
    occurred_on?: string;
    description?: string | null;
  };
  onDone?: () => void;
}

export function TransactionForm({ categories, defaultValues, onDone }: Props) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<Mode>(defaultValues?.kind ?? "expense");
  const [installments, setInstallments] = useState(1);
  const [amountInput, setAmountInput] = useState(
    defaultValues?.amount_cents != null ? (defaultValues.amount_cents / 100).toFixed(2) : "",
  );
  const [descInput, setDescInput] = useState(defaultValues?.description ?? "");
  const [catInput, setCatInput] = useState(defaultValues?.category_id ?? "");
  const [rulePreview, setRulePreview] = useState<number | null>(null);
  const [ruleFeedback, setRuleFeedback] = useState<string | null>(null);

  const kind: "income" | "expense" = mode;
  const filteredCategories = categories.filter((c) => c.kind === kind);

  function submit(fd: FormData) {
    setError(undefined);
    start(async () => {
      const res = await saveTransaction(fd);
      if (res?.error) setError(res.error);
      else onDone?.();
    });
  }

  const today = new Date().toISOString().slice(0, 10);

  const modeMeta: Record<Mode, { label: string; icon: LucideIcon }> = {
    expense: { label: "Saiu", icon: TrendingDown },
    income: { label: "Entrou", icon: TrendingUp },
  };

  return (
    <form action={submit} className="space-y-3 text-sm">
      {defaultValues?.id ? <input type="hidden" name="id" value={defaultValues.id} /> : null}

      <div className="flex gap-1 rounded-lg p-1" style={{ background: "var(--color-card)" }}>
        {(["expense", "income"] as Mode[]).map((m) => {
          const Icon = modeMeta[m].icon;
          return (
            <label
              key={m}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-center font-medium transition"
              style={{
                background: mode === m ? "var(--gradient-brand)" : "transparent",
                color: mode === m ? "white" : "var(--color-fg-muted)",
              }}
            >
              <input
                type="radio"
                name="mode"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="sr-only"
              />
              <Icon size={14} className="shrink-0" />
              {modeMeta[m].label}
            </label>
          );
        })}
      </div>

      <input type="hidden" name="kind" value={kind} />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="number"
          name="amount"
          step="0.01"
          min="0.01"
          required
          placeholder="Valor (R$)"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          className={inputCls}
          style={inputStyle}
        />
        <DatePicker name="occurred_on" defaultValue={defaultValues?.occurred_on ?? today} />
      </div>

      <Select
        aria-label="Categoria"
        name="category_id"
        value={catInput}
        onChange={(e) => {
          setCatInput(e.target.value);
          setRulePreview(null);
          setRuleFeedback(null);
        }}
        className={inputCls}
        style={inputStyle}
        key={kind}
      >
        <option value="">— Sem categoria —</option>
        {filteredCategories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.emoji ? `${c.emoji} ` : ""}
            {c.name}
          </option>
        ))}
      </Select>

      <input
        type="text"
        name="description"
        placeholder="Descrição (opcional)"
        maxLength={200}
        value={descInput}
        onChange={(e) => {
          setDescInput(e.target.value);
          setRulePreview(null);
          setRuleFeedback(null);
        }}
        className={inputCls}
        style={inputStyle}
      />

      {defaultValues?.id && descInput.trim().length > 0 ? (
        <div
          className="rounded-lg border px-2.5 py-2 text-xs"
          style={{ borderColor: "var(--color-border)", background: "var(--color-card)" }}
        >
          {rulePreview === null ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setRuleFeedback(null);
                start(async () => {
                  const res = await previewSimilarCategoryChanges(descInput);
                  if (res.error) setError(res.error);
                  else setRulePreview(res.count);
                });
              }}
              className="font-medium text-[#f0e4b0] hover:underline disabled:opacity-50"
            >
              Mudar todas com &ldquo;{descInput.trim()}&rdquo; (ver prévia)
            </button>
          ) : (
            <div className="space-y-1.5">
              <p style={{ color: "var(--color-fg-muted)" }}>
                Isso atualiza <strong>{rulePreview}</strong> lançamento(s) igual(is) e salva regra
                para futuros com essa descrição.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    start(async () => {
                      const res = await applyCategoryToSimilar(descInput, catInput || null);
                      if (res.error) setError(res.error);
                      else {
                        setRulePreview(null);
                        setRuleFeedback(
                          `Regra aplicada em ${res.updated ?? 0} lançamento(s) e salva para futuros.`,
                        );
                      }
                    });
                  }}
                  className="rounded-md px-2.5 py-1 font-semibold text-white disabled:opacity-50"
                  style={{ background: "var(--gradient-brand)" }}
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setRulePreview(null)}
                  className="rounded-md border px-2.5 py-1"
                  style={{ borderColor: "var(--color-border)", color: "var(--color-fg-muted)" }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
          {ruleFeedback ? (
            <p className="mt-1 font-medium" style={{ color: "var(--color-success)" }}>
              {ruleFeedback}
            </p>
          ) : null}
        </div>
      ) : null}

      {!defaultValues?.id && mode === "expense" ? (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <label
              htmlFor="tx-installments"
              className="shrink-0 text-xs"
              style={{ color: "var(--color-fg-muted)" }}
            >
              Parcelas
            </label>
            <input
              id="tx-installments"
              type="number"
              name="installments"
              min={1}
              max={48}
              value={installments}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value || "1", 10);
                setInstallments(Number.isInteger(v) ? Math.min(48, Math.max(1, v)) : 1);
              }}
              className={inputCls}
              style={inputStyle}
            />
          </div>
          {installments > 1 && Number.parseFloat(amountInput.replace(",", ".")) > 0 ? (
            <p className="text-[11px]" style={{ color: "var(--color-fg-subtle)" }}>
              {installments}× de R${" "}
              {(Number.parseFloat(amountInput.replace(",", ".")) / installments)
                .toFixed(2)
                .replace(".", ",")}{" "}
              (valor total dividido em {installments} meses)
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? <p style={{ color: "var(--color-danger)" }}>{error}</p> : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-50"
        style={{ background: "var(--gradient-brand)" }}
      >
        {pending ? "Salvando…" : defaultValues?.id ? "Atualizar" : "Adicionar"}
      </button>
    </form>
  );
}

const inputCls = "w-full rounded-lg border px-3 py-2 outline-none transition focus:ring-2";
const inputStyle: React.CSSProperties = {
  background: "var(--color-card)",
  borderColor: "var(--color-border)",
  color: "var(--color-fg)",
};
