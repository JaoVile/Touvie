"use client";

import { RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { syncPluggyNow } from "./actions";

export function PluggySyncCard({ configured }: { configured: boolean }) {
  const [status, setStatus] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, start] = useTransition();

  function handleSync() {
    if (pending) return;
    setStatus(null);
    start(async () => {
      const res = await syncPluggyNow();
      if (res.error) {
        setStatus({ tone: "err", text: res.error });
        return;
      }
      const base = `${res.imported ?? 0} novo(s) · ${res.skipped ?? 0} já existente(s) · ${res.accountsSynced ?? 0} conta(s).`;
      const warn = res.warnings?.length ? ` (${res.warnings.length} aviso)` : "";
      setStatus({ tone: "ok", text: base + warn });
    });
  }

  return (
    <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: "var(--color-fg-muted)" }}
        >
          Bancos (Meu Pluggy)
        </h3>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-medium"
          style={{
            background: "var(--color-card)",
            color: configured ? "var(--color-success)" : "var(--color-fg-subtle)",
            border: "1px solid var(--color-border)",
          }}
        >
          {configured ? "Conectado" : "Aguardando chaves"}
        </span>
      </div>

      {configured ? (
        <button
          type="button"
          onClick={handleSync}
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition hover:opacity-85 disabled:opacity-50"
          style={{
            borderColor: "var(--color-border)",
            background: "var(--color-card)",
            color: "var(--color-fg)",
          }}
        >
          <RefreshCw size={14} className={pending ? "animate-spin" : ""} aria-hidden />
          <span>{pending ? "Sincronizando…" : "Sincronizar Nubank / Mercado Pago"}</span>
        </button>
      ) : (
        <div
          className="space-y-1.5 rounded-lg border p-2.5 text-[11px]"
          style={{
            borderColor: "var(--color-border)",
            background: "var(--color-card)",
            color: "var(--color-fg-muted)",
          }}
        >
          <p>
            Configure no Vercel as variáveis{" "}
            <code className="font-mono text-[10px]">PLUGGY_CLIENT_ID</code>,{" "}
            <code className="font-mono text-[10px]">PLUGGY_CLIENT_SECRET</code> e{" "}
            <code className="font-mono text-[10px]">PLUGGY_ITEM_IDS</code> (separados por vírgula).
          </p>
          <p style={{ color: "var(--color-fg-subtle)" }}>
            A sincronização automática roda todo dia às 08h BRT, com deduplicação e suas regras de
            categoria.
          </p>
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
