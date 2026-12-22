"use client";

import { type ParsedStatementRow, parseStatementFile } from "@/lib/finance-import";
import { formatBRL } from "@/lib/utils";
import { Upload } from "lucide-react";
import { useState, useTransition } from "react";
import { importStatementRows } from "./actions";

export function ImportStatementCard() {
  const [preview, setPreview] = useState<ParsedStatementRow[] | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, start] = useTransition();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setStatus(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseStatementFile(file.name, text);
      if (rows.length === 0) {
        setPreview(null);
        setStatus({
          tone: "err",
          text: "Não encontrei lançamentos válidos nesse arquivo (.csv ou .ofx).",
        });
        return;
      }
      setFileName(file.name);
      setPreview(rows);
    } catch {
      setStatus({ tone: "err", text: "Não consegui ler o arquivo selecionado." });
    }
  }

  function confirmImport() {
    if (!preview || pending) return;
    setStatus(null);
    start(async () => {
      const res = await importStatementRows(preview);
      if (res.error) {
        setStatus({ tone: "err", text: res.error });
        return;
      }
      setPreview(null);
      setFileName(null);
      setStatus({
        tone: "ok",
        text: `${res.imported ?? 0} importado(s) · ${res.skipped ?? 0} duplicado(s) ignorado(s).`,
      });
    });
  }

  const totalIn = (preview ?? [])
    .filter((r) => r.kind === "income")
    .reduce((s, r) => s + r.amount_cents, 0);
  const totalOut = (preview ?? [])
    .filter((r) => r.kind === "expense")
    .reduce((s, r) => s + r.amount_cents, 0);

  return (
    <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
      <h3
        className="mb-2 text-xs font-semibold uppercase tracking-wide"
        style={{ color: "var(--color-fg-muted)" }}
      >
        Importar extrato (CSV / OFX)
      </h3>

      {!preview ? (
        <label
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-xs transition hover:opacity-85"
          style={{ borderColor: "var(--color-border)", color: "var(--color-fg-muted)" }}
        >
          <Upload size={14} aria-hidden />
          <span>Escolher arquivo .csv ou .ofx</span>
          <input type="file" accept=".csv,.ofx,.txt" onChange={onFile} className="sr-only" />
        </label>
      ) : (
        <div
          className="space-y-2 rounded-lg border p-2.5 text-xs"
          style={{ borderColor: "var(--color-border)", background: "var(--color-card)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-[#f5f2ea]">{fileName}</span>
            <span className="shrink-0 font-mono" style={{ color: "var(--color-fg-muted)" }}>
              {preview.length} itens
            </span>
          </div>
          <p style={{ color: "var(--color-fg-muted)" }}>
            Entradas: <span style={{ color: "var(--color-success)" }}>{formatBRL(totalIn)}</span> ·
            Saídas: <span style={{ color: "var(--color-danger)" }}>{formatBRL(totalOut)}</span>
          </p>
          <ul className="space-y-1 text-[11px]" style={{ color: "var(--color-fg-subtle)" }}>
            {preview.slice(0, 4).map((r, i) => (
              <li
                key={`${r.occurred_on}-${r.amount_cents}-${i}`}
                className="flex justify-between gap-2"
              >
                <span className="truncate">{r.description}</span>
                <span className="shrink-0 font-mono">
                  {r.kind === "income" ? "+" : "−"}
                  {formatBRL(r.amount_cents)}
                </span>
              </li>
            ))}
            {preview.length > 4 ? <li>+ {preview.length - 4} lançamento(s)...</li> : null}
          </ul>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={confirmImport}
              disabled={pending}
              className="rounded-md px-3 py-1.5 font-semibold text-white disabled:opacity-50"
              style={{ background: "var(--gradient-brand)" }}
            >
              {pending ? "Importando…" : "Confirmar importação"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPreview(null);
                setFileName(null);
              }}
              className="rounded-md border px-2.5 py-1.5"
              style={{ borderColor: "var(--color-border)", color: "var(--color-fg-muted)" }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {status ? (
        <p
          className="mt-2 text-xs font-medium"
          style={{ color: status.tone === "ok" ? "var(--color-success)" : "var(--color-danger)" }}
        >
          {status.text}
        </p>
      ) : null}
    </div>
  );
}
