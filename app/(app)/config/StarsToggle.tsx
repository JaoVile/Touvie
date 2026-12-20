"use client";

import { MotionSwitch } from "@/components/motion";
import { useEffect, useState } from "react";

// Espelha as constantes em components/StarField.tsx.
const STORAGE_KEY = "touvie:stars";
const EVENT = "touvie:stars";

export function StarsToggle() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    setOn(localStorage.getItem(STORAGE_KEY) !== "off");
  }, []);

  function pick(value: boolean) {
    setOn(value);
    localStorage.setItem(STORAGE_KEY, value ? "on" : "off");
    // O StarField escuta isto e liga/desliga na hora, sem reload.
    window.dispatchEvent(new CustomEvent(EVENT, { detail: value }));
  }

  return (
    <div
      className="rounded-xl border p-3.5"
      style={{ background: "var(--color-card)", borderColor: "var(--color-border)" }}
    >
      <MotionSwitch
        id="stars-toggle"
        checked={on}
        onCheckedChange={pick}
        label={on ? "Ligado" : "Desligado"}
        description={on ? "Céu de estrelas cintilando ao fundo." : "Fundo limpo, sem estrelas."}
      />
    </div>
  );
}
