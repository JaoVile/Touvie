"use client";

import { MotionRadioGroup } from "@/components/motion";
import { type QualityTier, readQuality, writeQuality } from "@/lib/quality";
import { useEffect, useState } from "react";

const OPTIONS: { value: QualityTier; label: string; description: string }[] = [
  {
    value: "completo",
    label: "Completo",
    description:
      "Todos os efeitos: cursor-fita, vidro fosco, céu de estrelas e animações. Melhor visual.",
  },
  {
    value: "desempenho",
    label: "Desempenho",
    description:
      "Leve e fluido: sem cursor-fita, sem desfoque de vidro nem estrelas. Ideal em máquinas modestas.",
  },
];

export function QualityPicker() {
  // null até hidratar (evita mismatch); então mostra o nível atual (auto-detectado
  // na 1ª vez, ou o salvo).
  const [tier, setTier] = useState<QualityTier | null>(null);

  useEffect(() => {
    setTier(readQuality());
    const onQuality = (e: Event) => {
      const v = (e as CustomEvent).detail;
      if (v === "completo" || v === "desempenho") setTier(v);
    };
    window.addEventListener("touvie:quality", onQuality);
    return () => window.removeEventListener("touvie:quality", onQuality);
  }, []);

  function pick(value: QualityTier) {
    setTier(value);
    writeQuality(value); // salva, aplica no <html> e avisa cursor/estrelas/CSS ao vivo
  }

  return (
    <MotionRadioGroup
      options={OPTIONS}
      value={tier}
      onValueChange={pick}
      ariaLabel="Nível de qualidade visual"
      layoutId="quality-picker-ring"
    />
  );
}
