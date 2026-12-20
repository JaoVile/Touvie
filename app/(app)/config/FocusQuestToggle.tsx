"use client";

import { setFocusQuestEnabled } from "@/components/focus-quest/actions";
import { MotionSwitch } from "@/components/motion";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function FocusQuestToggle({ initial }: { initial: boolean }) {
  const t = useTranslations("focoDoDia");
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function pick(value: boolean) {
    if (busy || value === on) return;
    setOn(value);
    setBusy(true);
    const res = await setFocusQuestEnabled(value);
    setBusy(false);
    if (!res.ok) setOn(!value); // reverte se falhou
  }

  return (
    <div
      className="rounded-xl border p-3.5"
      style={{ background: "var(--color-card)", borderColor: "var(--color-border)" }}
    >
      <MotionSwitch
        id="focus-quest-toggle"
        checked={on}
        onCheckedChange={pick}
        disabled={busy}
        label={on ? t("enabledLabel") : t("disabledLabel")}
      />
    </div>
  );
}
