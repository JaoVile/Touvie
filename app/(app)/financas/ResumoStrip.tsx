"use client";

import type { ReactNode } from "react";
import { MaskedBRL } from "./PrivacyProvider";

interface Props {
  emConta: number;
  aPagar: number;
  sobraMes: number;
  hasPluggyBank?: boolean;
  limiteComprometido?: number;
}

export function ResumoStrip({
  emConta,
  aPagar,
  sobraMes,
  hasPluggyBank = false,
  limiteComprometido = 0,
}: Props) {
  const faturaHint: ReactNode =
    limiteComprometido > 0 ? (
      <>
        limite: <MaskedBRL cents={limiteComprometido} />
      </>
    ) : (
      "contas do mês"
    );

  return (
    <div className="mb-4 grid grid-cols-3 gap-2">
      <Card
        label="Em conta"
        cents={emConta}
        color={emConta >= 0 ? "var(--color-fg)" : "var(--color-danger)"}
        hint={hasPluggyBank ? "saldo real Pluggy" : "saldo atual"}
      />
      <Card
        label="Fatura do mês"
        cents={aPagar}
        color={aPagar > 0 ? "var(--color-accent)" : "var(--color-fg-muted)"}
        hint={faturaHint}
      />
      <Card
        label="Sobra do mês"
        cents={sobraMes}
        color={sobraMes >= 0 ? "var(--color-success)" : "var(--color-danger)"}
        hint="real sem Pix próprio"
      />
    </div>
  );
}

function Card({
  label,
  cents,
  color,
  hint,
}: {
  label: string;
  cents: number;
  color: string;
  hint: ReactNode;
}) {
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
      <div className="mt-0.5 font-mono text-base font-semibold sm:text-lg" style={{ color }}>
        <MaskedBRL cents={cents} />
      </div>
      <div className="mt-0.5 truncate text-[10px]" style={{ color: "var(--color-fg-subtle)" }}>
        {hint}
      </div>
    </div>
  );
}
