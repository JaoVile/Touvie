"use client";

import { MotionSwitch } from "@/components/motion";
import { useEffect, useState } from "react";

// Espelha as constantes em components/CursorTrail.tsx.
const STORAGE_KEY = "touvie:cursor";
const EVENT = "touvie:cursor";

export function CursorToggle() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    setOn(localStorage.getItem(STORAGE_KEY) !== "off");
  }, []);

  function pick(value: boolean) {
    setOn(value);
    localStorage.setItem(STORAGE_KEY, value ? "on" : "off");
    // O CursorTrail escuta isto e liga/desliga na hora, sem reload.
    window.dispatchEvent(new CustomEvent(EVENT, { detail: value }));
  }

  return (
    <div
      className="rounded-xl border p-3.5"
      style={{ background: "var(--color-card)", borderColor: "var(--color-border)" }}
    >
      <MotionSwitch
        id="cursor-trail-toggle"
        checked={on}
        onCheckedChange={pick}
        label={on ? "Ligado" : "Desligado"}
        description={
          on
            ? "Rastro de pauta musical seguindo o cursor."
            : "Cursor comum. Mais leve em máquinas modestas."
        }
      />
    </div>
  );
}
