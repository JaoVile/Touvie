"use client";

import { hapticImpact } from "@/lib/haptics";
import {
  type RoutineNotificationBlock,
  type SyncWindowOptions,
  syncRoutineLocalNotifications,
} from "@/lib/local-notifications";
import { Bell, BellRing } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function RoutineRemindersButton({
  blocks,
  windowFilter,
  hideSettingsLink = false,
}: {
  blocks: RoutineNotificationBlock[];
  windowFilter?: SyncWindowOptions;
  hideSettingsLink?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: "ok" | "info"; text: string } | null>(null);

  async function handleEnable() {
    if (busy) return;
    hapticImpact("light");
    setBusy(true);
    setStatus(null);
    const result = await syncRoutineLocalNotifications(blocks, windowFilter);
    setStatus({ tone: result.ok ? "ok" : "info", text: result.message });
    setBusy(false);
  }

  return (
    <div className="mt-3 border-t pt-3" style={{ borderColor: "rgb(206 228 248 / 0.14)" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleEnable}
          disabled={busy}
          className="chip-liquid-glass focus-gold inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium text-[#f0e4b0] disabled:opacity-50"
        >
          {status?.tone === "ok" ? (
            <BellRing size={13} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Bell size={13} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{busy ? "Ativando…" : "Ativar lembretes no celular"}</span>
        </button>

        {!hideSettingsLink ? (
          <Link
            href="/notificacoes"
            className="focus-gold text-xs font-medium text-[#f0e4b0] hover:underline"
          >
            Configurar notificações →
          </Link>
        ) : null}
      </div>

      {status ? (
        <output
          className="mt-2 block text-xs"
          style={{
            color: status.tone === "ok" ? "var(--color-success)" : "var(--color-fg-muted)",
          }}
        >
          {status.text}
        </output>
      ) : null}
    </div>
  );
}
